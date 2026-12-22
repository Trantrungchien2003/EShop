using System.Globalization;
using System.Net;
using System.Text;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Shop.Application.Notifications;
using Shop.Application.Stores;
using Shop.Domain.Common;
using Shop.Domain.Leads;
using Shop.Domain.Orders;
using Shop.Infrastructure.Persistence;

namespace Shop.Infrastructure.Notifications;

/// <summary>Loads order and lead data and builds notification emails for staff and customers.</summary>
public class NotificationJobs(
    ShopDbContext context,
    IStoreSettingsRepository storeSettings,
    IEmailSender emailSender,
    IOptions<SiteOptions> siteOptions)
{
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
                $"- {item.ProductName} ({item.Sku}) x {item.Quantity}: {FormatMoney(order.CurrencyCode, item.LineTotal)}");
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
                $"<li>{Encode(item.ProductName)} ({Encode(item.Sku)}) &times; {item.Quantity}: {Encode(FormatMoney(order.CurrencyCode, item.LineTotal))}</li>");
        }

        html.Append("</ul>");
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
                    $"- {item.ProductName} ({item.Sku}) x {item.Quantity}: {FormatMoney(order.CurrencyCode, item.LineTotal)}");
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
                    $"<li>{Encode(item.ProductName)} ({Encode(item.Sku)}) &times; {item.Quantity}: {Encode(FormatMoney(order.CurrencyCode, item.LineTotal))}</li>");
            }

            html.Append("</ul>");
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
                    $"- {item.ProductName} ({item.Sku}) x {item.Quantity}: {FormatMoney(order.CurrencyCode, item.LineTotal)}");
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
                    $"<li>{Encode(item.ProductName)} ({Encode(item.Sku)}) &times; {item.Quantity}: {Encode(FormatMoney(order.CurrencyCode, item.LineTotal))}</li>");
            }

            html.Append("</ul>");
            html.Append(CultureInfo.InvariantCulture, $"<p><strong>Tổng tiền hàng:</strong> {Encode(total)}</p>");
            html.Append("<p>Phí vận chuyển sẽ được nhân viên xác nhận và thông báo sau.</p>");
            html.Append(CultureInfo.InvariantCulture, $"<p>Theo dõi đơn hàng bằng mã đơn hàng và số điện thoại tại: <a href=\"{Encode(trackingUrl)}\">{Encode(trackingUrl)}</a></p>");
        }

        html.Append("</body></html>");

        await emailSender.SendAsync(
            new EmailMessage(order.Email, subject, text.ToString(), html.ToString()),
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
        var sourceLabel = lead.Source == LeadSource.QuoteForm ? "Yêu cầu báo giá" : "Yêu cầu tư vấn";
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
        html.Append("</body></html>");

        await emailSender.SendAsync(
            new EmailMessage(recipient, subject, text.ToString(), html.ToString()),
            cancellationToken);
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
