using System.Globalization;
using System.Net;
using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Shop.Application.Notifications;
using Shop.Application.Stock;
using Shop.Application.Stores;
using Shop.Domain.Common;
using Shop.Domain.Leads;
using Shop.Domain.Orders;
using Shop.Infrastructure.Persistence;
using Shop.Infrastructure.Users;

namespace Shop.Infrastructure.Notifications;

/// <summary>Builds notification emails for staff and customers from current shop data.</summary>
public class NotificationJobs(
    ShopDbContext context,
    IStoreSettingsRepository storeSettings,
    IEmailSender emailSender,
    IOptions<SiteOptions> siteOptions,
    UserManager<User> userManager)
{
    public async Task SendQuestionAnswerAsync(int questionId, string answer, CancellationToken cancellationToken)
    {
        var item = await (from q in context.ProductQuestions
                          join product in context.Products on q.ProductId equals product.Id
                          from translation in product.Translations
                          where q.Id == questionId && translation.Language == q.Language
                          select new { q.Email, q.Language, q.Question, translation.Name, translation.Slug })
            .SingleOrDefaultAsync(cancellationToken);
        if (item?.Email is null) return;

        var english = item.Language == Language.En;
        var subject = english ? "Your product question has been answered" : "Cửa hàng đã trả lời câu hỏi của bạn";
        var url = BuildUrl($"/{(english ? "en" : "vi")}/products/{item.Slug}");
        var questionLabel = english ? "Question" : "Câu hỏi";
        var answerLabel = english ? "Answer" : "Trả lời";
        var text = $"{item.Name}\n{url}\n\n{questionLabel}: {item.Question}\n\n{answerLabel}: {answer}";
        var html = $"<!DOCTYPE html><html><body><h2>{subject}</h2><a href=\"{Encode(url)}\">{Encode(item.Name)}</a>" +
            $"<p>{questionLabel}: {Encode(item.Question)}</p><p>{answerLabel}: {Encode(answer)}</p></body></html>";
        await emailSender.SendAsync(new EmailMessage(item.Email, subject, text, html), cancellationToken);
    }

    public async Task SendLowStockAlertAsync(CancellationToken cancellationToken)
    {
        var recipient = await ResolveStaffRecipientAsync(cancellationToken);
        if (recipient is null)
        {
            return;
        }

        var query = new StockQuery { LowStock = true };
        var items = await query.SelectItems(context.Products.AsNoTracking()).ToListAsync(cancellationToken);
        if (items.Count == 0)
        {
            return;
        }

        const string Subject = "Sản phẩm sắp hết hàng";
        var text = new StringBuilder().AppendLine(Subject);
        var html = new StringBuilder("<!DOCTYPE html><html><body>");
        html.Append(CultureInfo.InvariantCulture, $"<h2>{Subject}</h2><ul>");
        foreach (var item in items)
        {
            var url = BuildUrl($"/admin/stock/{item.ProductId}");
            var label = $"{item.Sku} – {item.Name}";
            var quantities = $"Tồn kho: {item.Stock}, ngưỡng cảnh báo: {item.LowStockLevel}";
            text.AppendLine(CultureInfo.InvariantCulture, $"- {label}. {quantities}. {url}");
            html.Append(CultureInfo.InvariantCulture,
                $"<li><a href=\"{Encode(url)}\">{Encode(label)}</a><br>{quantities}</li>");
        }

        html.Append("</ul></body></html>");
        await emailSender.SendAsync(new EmailMessage(recipient, Subject, text.ToString(), html.ToString()), cancellationToken);
    }

    public async Task SendOrderNotificationToStaffAsync(int orderId, CancellationToken cancellationToken)
    {
        var recipient = await ResolveStaffRecipientAsync(cancellationToken);
        if (recipient is null)
        {
            return;
        }

        var order = await context.Orders
            .AsNoTracking()
            .Include(item => item.Items)
            .SingleOrDefaultAsync(item => item.Id == orderId, cancellationToken);
        if (order is null)
        {
            return;
        }

        var adminUrl = BuildUrl($"/admin/orders/{order.Id}");
        var items = order.Items.OrderBy(item => item.Id).ToArray();
        var total = FormatMoney(order.CurrencyCode, order.Total);
        var paymentMethod = FormatPaymentMethodVi(order.PaymentMethod);
        var subject = $"Đơn hàng mới {SanitizeHeader(order.Code)}";

        var text = new StringBuilder();
        text.AppendLine(CultureInfo.InvariantCulture, $"Đơn hàng mới: {order.Code}");
        text.AppendLine(CultureInfo.InvariantCulture, $"Khách hàng: {order.CustomerName}");
        text.AppendLine(CultureInfo.InvariantCulture, $"Số điện thoại: {order.Phone}");
        if (!string.IsNullOrWhiteSpace(order.Email))
        {
            text.AppendLine(CultureInfo.InvariantCulture, $"Email: {order.Email}");
        }

        text.AppendLine(CultureInfo.InvariantCulture, $"Thanh toán: {paymentMethod}");
        text.AppendLine("Sản phẩm:");
        foreach (var item in items)
        {
            text.AppendLine(
                CultureInfo.InvariantCulture,
                $"- {item.ProductName} ({item.Sku}) x {item.Quantity}: {FormatMoney(order.CurrencyCode, item.LineTotal)}{LineDiscount(order, item)}");
        }

        if (order.DiscountCode != null)
        {
            text.AppendLine(DiscountLabel(order, false));
        }
        text.AppendLine(CultureInfo.InvariantCulture, $"Tổng tiền: {total}");
        text.AppendLine(CultureInfo.InvariantCulture, $"Xem chi tiết: {adminUrl}");

        var html = new StringBuilder();
        html.Append("<!DOCTYPE html><html><body>");
        html.Append(CultureInfo.InvariantCulture, $"<h2>Đơn hàng mới {Encode(order.Code)}</h2>");
        html.Append(CultureInfo.InvariantCulture, $"<p><strong>Khách hàng:</strong> {Encode(order.CustomerName)}<br>");
        html.Append(CultureInfo.InvariantCulture, $"<strong>Số điện thoại:</strong> {Encode(order.Phone)}<br>");
        if (!string.IsNullOrWhiteSpace(order.Email))
        {
            html.Append(CultureInfo.InvariantCulture, $"<strong>Email:</strong> {Encode(order.Email)}<br>");
        }

        html.Append(CultureInfo.InvariantCulture, $"<strong>Thanh toán:</strong> {Encode(paymentMethod)}</p>");
        html.Append("<ul>");
        foreach (var item in items)
        {
            html.Append(
                CultureInfo.InvariantCulture,
                $"<li>{Encode(item.ProductName)} ({Encode(item.Sku)}) &times; {item.Quantity}: {Encode(FormatMoney(order.CurrencyCode, item.LineTotal))}{Encode(LineDiscount(order, item))}</li>");
        }

        html.Append("</ul>");
        if (order.DiscountCode != null)
        {
            html.Append(CultureInfo.InvariantCulture, $"<p>{Encode(DiscountLabel(order, false))}</p>");
        }
        html.Append(CultureInfo.InvariantCulture, $"<p><strong>Tổng tiền:</strong> {Encode(total)}</p>");
        html.Append(CultureInfo.InvariantCulture, $"<p><a href=\"{Encode(adminUrl)}\">{Encode(adminUrl)}</a></p>");
        html.Append("</body></html>");

        await emailSender.SendAsync(
            new EmailMessage(recipient, subject, text.ToString(), html.ToString()),
            cancellationToken);
    }

    public async Task SendOrderConfirmationToCustomerAsync(int orderId, CancellationToken cancellationToken)
    {
        var order = await context.Orders
            .AsNoTracking()
            .Include(item => item.Items)
            .SingleOrDefaultAsync(item => item.Id == orderId, cancellationToken);
        if (order is null || string.IsNullOrWhiteSpace(order.Email))
        {
            return;
        }

        var isEnglish = order.Language == Language.En;
        var trackingUrl = BuildUrl(isEnglish ? "/en/order-tracking" : "/vi/order-tracking");
        var items = order.Items.OrderBy(item => item.Id).ToArray();
        var total = FormatMoney(order.CurrencyCode, order.Total);
        var subject = isEnglish
            ? $"Order confirmation {SanitizeHeader(order.Code)}"
            : $"Xác nhận đơn hàng {SanitizeHeader(order.Code)}";

        var text = new StringBuilder();
        var html = new StringBuilder();
        html.Append("<!DOCTYPE html><html><body>");

        if (isEnglish)
        {
            text.AppendLine(CultureInfo.InvariantCulture, $"Thank you for your order {order.Code}.");
            text.AppendLine("Items:");
            foreach (var item in items)
            {
                text.AppendLine(
                    CultureInfo.InvariantCulture,
                    $"- {item.ProductName} ({item.Sku}) x {item.Quantity}: {FormatMoney(order.CurrencyCode, item.LineTotal)}{LineDiscount(order, item)}");
            }

            if (order.DiscountCode != null)
            {
                text.AppendLine(DiscountLabel(order, true));
            }
            text.AppendLine(CultureInfo.InvariantCulture, $"Total: {total}");
            text.AppendLine("The shipping fee will be confirmed and communicated separately by our staff.");
            text.AppendLine(CultureInfo.InvariantCulture, $"Track your order with your order code and phone number at: {trackingUrl}");

            html.Append(CultureInfo.InvariantCulture, $"<h2>Order confirmation {Encode(order.Code)}</h2>");
            html.Append("<p>Thank you for your order.</p>");
            html.Append("<ul>");
            foreach (var item in items)
            {
                html.Append(
                    CultureInfo.InvariantCulture,
                    $"<li>{Encode(item.ProductName)} ({Encode(item.Sku)}) &times; {item.Quantity}: {Encode(FormatMoney(order.CurrencyCode, item.LineTotal))}{Encode(LineDiscount(order, item))}</li>");
            }

            html.Append("</ul>");
            if (order.DiscountCode != null)
            {
                html.Append(CultureInfo.InvariantCulture, $"<p>{Encode(DiscountLabel(order, true))}</p>");
            }
            html.Append(CultureInfo.InvariantCulture, $"<p><strong>Total:</strong> {Encode(total)}</p>");
            html.Append("<p>The shipping fee will be confirmed and communicated separately by our staff.</p>");
            html.Append(CultureInfo.InvariantCulture, $"<p>Track your order with your order code and phone number: <a href=\"{Encode(trackingUrl)}\">{Encode(trackingUrl)}</a></p>");
        }
        else
        {
            text.AppendLine(CultureInfo.InvariantCulture, $"Cảm ơn bạn đã đặt hàng. Mã đơn hàng của bạn là {order.Code}.");
            text.AppendLine("Sản phẩm:");
            foreach (var item in items)
            {
                text.AppendLine(
                    CultureInfo.InvariantCulture,
                    $"- {item.ProductName} ({item.Sku}) x {item.Quantity}: {FormatMoney(order.CurrencyCode, item.LineTotal)}{LineDiscount(order, item)}");
            }

            if (order.DiscountCode != null)
            {
                text.AppendLine(DiscountLabel(order, false));
            }
            text.AppendLine(CultureInfo.InvariantCulture, $"Tổng tiền hàng: {total}");
            text.AppendLine("Phí vận chuyển sẽ được nhân viên xác nhận và thông báo sau.");
            text.AppendLine(CultureInfo.InvariantCulture, $"Theo dõi đơn hàng bằng mã đơn hàng và số điện thoại tại: {trackingUrl}");

            html.Append(CultureInfo.InvariantCulture, $"<h2>Xác nhận đơn hàng {Encode(order.Code)}</h2>");
            html.Append("<p>Cảm ơn bạn đã đặt hàng.</p>");
            html.Append("<ul>");
            foreach (var item in items)
            {
                html.Append(
                    CultureInfo.InvariantCulture,
                    $"<li>{Encode(item.ProductName)} ({Encode(item.Sku)}) &times; {item.Quantity}: {Encode(FormatMoney(order.CurrencyCode, item.LineTotal))}{Encode(LineDiscount(order, item))}</li>");
            }

            html.Append("</ul>");
            if (order.DiscountCode != null)
            {
                html.Append(CultureInfo.InvariantCulture, $"<p>{Encode(DiscountLabel(order, false))}</p>");
            }
            html.Append(CultureInfo.InvariantCulture, $"<p><strong>Tổng tiền hàng:</strong> {Encode(total)}</p>");
            html.Append("<p>Phí vận chuyển sẽ được nhân viên xác nhận và thông báo sau.</p>");
            html.Append(CultureInfo.InvariantCulture, $"<p>Theo dõi đơn hàng bằng mã đơn hàng và số điện thoại tại: <a href=\"{Encode(trackingUrl)}\">{Encode(trackingUrl)}</a></p>");
        }

        html.Append("</body></html>");

        await emailSender.SendAsync(
            new EmailMessage(order.Email, subject, text.ToString(), html.ToString()),
            cancellationToken);
    }

    /// <summary>
    /// Sends a password reset link when the email belongs to a customer account. The token is made here, when the
    /// email is sent, so it is never stored with the queued job. Staff accounts are reset by an administrator.
    /// </summary>
    public async Task SendPasswordResetAsync(string email, Language language, CancellationToken cancellationToken)
    {
        var user = await userManager.FindByEmailAsync(email);
        if (user?.Email is null || (await userManager.GetRolesAsync(user)).Count > 0)
        {
            return;
        }

        var token = await userManager.GeneratePasswordResetTokenAsync(user);
        var isEnglish = language == Language.En;

        // The details follow # so that browsers never send them to a server, not even in the Referer header.
        var resetUrl = BuildUrl(string.Concat(
            isEnglish ? "/en/reset-password#email=" : "/vi/reset-password#email=",
            Uri.EscapeDataString(user.Email),
            "&token=",
            Uri.EscapeDataString(token)));
        var minutes = (int)CustomerAccountService.ResetLinkLifetime.TotalMinutes;
        var name = string.IsNullOrWhiteSpace(user.FullName) ? null : user.FullName;
        var subject = isEnglish ? "Reset your password" : "Đặt lại mật khẩu";

        string[] lines = isEnglish
            ?
            [
                name is null ? "Hello," : $"Hello {name},",
                $"We received a request to reset the password of the account {user.Email}.",
                $"Open this link within {minutes} minutes to choose a new password:",
            ]
            :
            [
                name is null ? "Xin chào," : $"Xin chào {name},",
                $"Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản {user.Email}.",
                $"Mở liên kết sau trong vòng {minutes} phút để đặt mật khẩu mới:",
            ];
        var ignore = isEnglish
            ? "If you did not ask for this, ignore this email: your password stays the same."
            : "Nếu bạn không yêu cầu, hãy bỏ qua email này: mật khẩu của bạn vẫn giữ nguyên.";

        await SendAccountLinkAsync(user.Email, subject, lines, resetUrl, ignore, cancellationToken);
    }

    public async Task SendEmailConfirmationAsync(string email, Language language, CancellationToken cancellationToken)
    {
        var user = await userManager.FindByEmailAsync(email);
        if (user?.Email is null || user.EmailConfirmed || (await userManager.GetRolesAsync(user)).Count > 0)
        {
            return;
        }

        var token = await userManager.GenerateEmailConfirmationTokenAsync(user);
        var isEnglish = language == Language.En;
        var url = BuildUrl(string.Concat(
            isEnglish ? "/en/confirm-email#email=" : "/vi/confirm-email#email=",
            Uri.EscapeDataString(user.Email),
            "&token=",
            Uri.EscapeDataString(token)));
        var hours = (int)CustomerAccountService.ConfirmationLinkLifetime.TotalHours;
        var subject = isEnglish ? "Confirm your email" : "Xác nhận email";
        string[] lines = isEnglish
            ? ["Hello,", $"To place orders, confirm {user.Email} using this link within {hours} hours:"]
            : ["Xin chào,", $"Để đặt hàng, hãy xác nhận {user.Email} qua liên kết sau trong vòng {hours} giờ:"];
        var ignore = isEnglish
            ? "If you did not create this account, ignore this email."
            : "Nếu bạn không tạo tài khoản này, hãy bỏ qua email này.";
        await SendAccountLinkAsync(user.Email, subject, lines, url, ignore, cancellationToken);
    }

    private async Task SendAccountLinkAsync(
        string email, string subject, string[] lines, string url, string ignore, CancellationToken cancellationToken)
    {
        var text = new StringBuilder();
        foreach (var line in lines)
        {
            text.AppendLine(line);
        }

        text.AppendLine(url);
        text.AppendLine(ignore);

        var html = new StringBuilder();
        html.Append("<!DOCTYPE html><html><body>");
        foreach (var line in lines)
        {
            html.Append(CultureInfo.InvariantCulture, $"<p>{Encode(line)}</p>");
        }

        html.Append(CultureInfo.InvariantCulture, $"<p><a href=\"{Encode(url)}\">{Encode(url)}</a></p>");
        html.Append(CultureInfo.InvariantCulture, $"<p>{Encode(ignore)}</p>");
        html.Append("</body></html>");

        await emailSender.SendAsync(
            new EmailMessage(email, subject, text.ToString(), html.ToString()),
            cancellationToken);
    }

    public async Task SendLeadNotificationToStaffAsync(int leadId, CancellationToken cancellationToken)
    {
        var recipient = await ResolveStaffRecipientAsync(cancellationToken);
        if (recipient is null)
        {
            return;
        }

        var lead = await context.Leads
            .AsNoTracking()
            .Include(item => item.Product)
                .ThenInclude(product => product!.Translations)
            .SingleOrDefaultAsync(item => item.Id == leadId, cancellationToken);
        if (lead is null)
        {
            return;
        }

        var adminUrl = BuildUrl($"/admin/leads/{lead.Id}");
        var sourceLabel = lead.Source switch
        {
            LeadSource.QuoteForm => "Yêu cầu báo giá",
            LeadSource.Chat => "Yêu cầu gặp nhân viên từ trợ lý AI",
            _ => "Yêu cầu tư vấn",
        };
        var productName = lead.Product?.Translations
            .FirstOrDefault(translation => translation.Language == Language.Vi)?.Name;
        var subject = $"{sourceLabel} mới từ {SanitizeHeader(lead.Name)}";

        var text = new StringBuilder();
        text.AppendLine(CultureInfo.InvariantCulture, $"{sourceLabel} mới (#{lead.Id})");
        text.AppendLine(CultureInfo.InvariantCulture, $"Khách hàng: {lead.Name}");
        if (!string.IsNullOrWhiteSpace(lead.Phone))
        {
            text.AppendLine(CultureInfo.InvariantCulture, $"Số điện thoại: {lead.Phone}");
        }

        if (!string.IsNullOrWhiteSpace(lead.Email))
        {
            text.AppendLine(CultureInfo.InvariantCulture, $"Email: {lead.Email}");
        }

        text.AppendLine(CultureInfo.InvariantCulture, $"Quốc gia: {lead.CountryCode}");
        if (lead.Product is not null)
        {
            text.AppendLine(CultureInfo.InvariantCulture, $"Sản phẩm: {productName ?? lead.Product.Sku} ({lead.Product.Sku})");
        }

        if (lead.Quantity is { } quantity)
        {
            text.AppendLine(CultureInfo.InvariantCulture, $"Số lượng: {quantity}");
        }

        if (!string.IsNullOrWhiteSpace(lead.Message))
        {
            text.AppendLine(CultureInfo.InvariantCulture, $"Nội dung: {lead.Message}");
        }

        text.AppendLine(CultureInfo.InvariantCulture, $"Xem chi tiết: {adminUrl}");
        var chatNumber = lead.ChatSessionId is { } chatSessionId
            ? await context.ChatSessions
                .Where(session => session.Id == chatSessionId)
                .Select(session => (int?)session.Number)
                .SingleOrDefaultAsync(cancellationToken)
            : null;
        var chatUrl = chatNumber is { } number ? BuildUrl($"/admin/chats/{number}") : null;
        if (chatUrl is not null)
        {
            text.AppendLine(CultureInfo.InvariantCulture, $"Xem cuộc trò chuyện với trợ lý AI: {chatUrl}");
        }

        var html = new StringBuilder();
        html.Append("<!DOCTYPE html><html><body>");
        html.Append(CultureInfo.InvariantCulture, $"<h2>{Encode(sourceLabel)} mới (#{lead.Id})</h2>");
        html.Append(CultureInfo.InvariantCulture, $"<p><strong>Khách hàng:</strong> {Encode(lead.Name)}<br>");
        if (!string.IsNullOrWhiteSpace(lead.Phone))
        {
            html.Append(CultureInfo.InvariantCulture, $"<strong>Số điện thoại:</strong> {Encode(lead.Phone)}<br>");
        }

        if (!string.IsNullOrWhiteSpace(lead.Email))
        {
            html.Append(CultureInfo.InvariantCulture, $"<strong>Email:</strong> {Encode(lead.Email)}<br>");
        }

        html.Append(CultureInfo.InvariantCulture, $"<strong>Quốc gia:</strong> {Encode(lead.CountryCode)}");
        if (lead.Product is not null)
        {
            html.Append(CultureInfo.InvariantCulture, $"<br><strong>Sản phẩm:</strong> {Encode(productName ?? lead.Product.Sku)} ({Encode(lead.Product.Sku)})");
        }

        if (lead.Quantity is { } htmlQuantity)
        {
            html.Append(CultureInfo.InvariantCulture, $"<br><strong>Số lượng:</strong> {htmlQuantity}");
        }

        html.Append("</p>");
        if (!string.IsNullOrWhiteSpace(lead.Message))
        {
            html.Append(CultureInfo.InvariantCulture, $"<p><strong>Nội dung:</strong> {Encode(lead.Message)}</p>");
        }

        html.Append(CultureInfo.InvariantCulture, $"<p><a href=\"{Encode(adminUrl)}\">{Encode(adminUrl)}</a></p>");
        if (chatUrl is not null)
        {
            html.Append(CultureInfo.InvariantCulture, $"<p><a href=\"{Encode(chatUrl)}\">Xem cuộc trò chuyện với trợ lý AI</a></p>");
        }
        html.Append("</body></html>");

        await emailSender.SendAsync(
            new EmailMessage(recipient, subject, text.ToString(), html.ToString()),
            cancellationToken);
    }

    public async Task SendRepairNotificationToStaffAsync(int ticketId, CancellationToken cancellationToken)
    {
        var recipient = await ResolveStaffRecipientAsync(cancellationToken);
        if (recipient is null)
        {
            return;
        }

        var ticket = await context.RepairTickets.AsNoTracking()
            .SingleOrDefaultAsync(item => item.Id == ticketId, cancellationToken);
        if (ticket is null)
        {
            return;
        }

        var url = BuildUrl($"/admin/repairs/{ticket.Id}");
        var subject = $"Yêu cầu sửa chữa mới {SanitizeHeader(ticket.Code)}";
        var details = $"""
            Khách hàng: {ticket.CustomerName}
            Số điện thoại: {ticket.Phone}
            Email: {ticket.Email}
            Số sê-ri: {ticket.SerialNumber}
            Sản phẩm: {ticket.ProductText}
            Tình trạng máy: {ticket.Problem}
            """;
        var text = $"{subject}\n{details}\nXem phiếu: {url}";
        var html = $"""
            <!DOCTYPE html><html><body><h2>{Encode(subject)}</h2>
            <p>{Encode(details).ReplaceLineEndings("<br>")}</p>
            <a href="{Encode(url)}">Xem phiếu sửa chữa</a></body></html>
            """;
        await emailSender.SendAsync(new EmailMessage(recipient, subject, text, html), cancellationToken);
    }

    public async Task SendRepairConfirmationToCustomerAsync(int ticketId, CancellationToken cancellationToken)
    {
        var ticket = await context.RepairTickets.AsNoTracking().Where(item => item.Id == ticketId)
            .Select(item => new { item.Code, item.Email, item.Language }).SingleOrDefaultAsync(cancellationToken);
        if (ticket?.Email is null)
        {
            return;
        }

        var english = ticket.Language == Language.En;
        var subject = english
            ? $"Repair request confirmation {SanitizeHeader(ticket.Code)}"
            : $"Xác nhận yêu cầu sửa chữa {SanitizeHeader(ticket.Code)}";
        var message = english
            ? $"We received your repair request. Use code {ticket.Code} and your phone number to track the repair."
            : $"Cửa hàng đã nhận yêu cầu sửa chữa của bạn. Dùng mã {ticket.Code} và số điện thoại để tra cứu tiến độ sửa chữa.";
        var html = $"<!DOCTYPE html><html><body><h2>{Encode(subject)}</h2><p>{Encode(message)}</p></body></html>";
        await emailSender.SendAsync(new EmailMessage(ticket.Email, subject, message, html), cancellationToken);
    }

    private async Task<string?> ResolveStaffRecipientAsync(CancellationToken cancellationToken)
    {
        var settings = await storeSettings.FindAsync(cancellationToken);
        if (!string.IsNullOrWhiteSpace(settings?.NotificationEmail))
        {
            return settings.NotificationEmail;
        }

        return !string.IsNullOrWhiteSpace(settings?.Email) ? settings.Email : null;
    }

    private string BuildUrl(string path)
    {
        var baseUrl = (siteOptions.Value.BaseUrl ?? string.Empty).TrimEnd('/');
        return string.Concat(baseUrl, path);
    }

    private static string Encode(string value) => WebUtility.HtmlEncode(value);

    private static string SanitizeHeader(string value) => SmtpEmailSender.SanitizeHeader(value);

    private static string DiscountLabel(Order order, bool english) =>
        $"{(english ? "Discount code" : "Mã giảm giá")} {order.DiscountCode}: -{FormatMoney(order.CurrencyCode, order.DiscountAmount)}";

    private static string LineDiscount(Order order, OrderItem item) =>
        item.CodeDiscount > 0 ? $" ({order.DiscountCode}: -{FormatMoney(order.CurrencyCode, item.CodeDiscount)})" : string.Empty;

    private static string FormatMoney(CurrencyCode currency, decimal amount) => currency switch
    {
        CurrencyCode.Vnd => string.Create(CultureInfo.InvariantCulture, $"{amount:#,##0} VND"),
        CurrencyCode.Usd => string.Create(CultureInfo.InvariantCulture, $"${amount:#,##0.00}"),
        _ => amount.ToString(CultureInfo.InvariantCulture),
    };

    private static string FormatPaymentMethodVi(PaymentMethod method) => method switch
    {
        PaymentMethod.CashOnDelivery => "Thanh toán khi nhận hàng (COD)",
        PaymentMethod.BankTransfer => "Chuyển khoản ngân hàng",
        _ => method.ToString(),
    };
}
