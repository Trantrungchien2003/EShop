using System.Net;
using System.Net.Http.Json;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Customers;
using Shop.Application.Products;
using Shop.Application.Users;
using Shop.Domain.Brands;
using Shop.Domain.Categories;
using Shop.Domain.Common;
using Shop.Infrastructure.Persistence;

namespace Shop.Tests.Api;

public class CustomerApiFixture : ApiFixture
{
    public const string Password = "correct horse battery";

    public const decimal Price = 1_000_000m;

    private static int _lastNumber;

    public static readonly Uri RegisterPath = new("/api/account/register", UriKind.Relative);

    public static string NewEmail() => $"customer{Interlocked.Increment(ref _lastNumber)}-{Guid.NewGuid():N}@example.com";

    public static Task<HttpResponseMessage> RegisterAsync(
        HttpClient client, string email, string? phone = null, bool rememberMe = false) =>
        client.PostAsJsonAsync(
            RegisterPath,
            new RegisterCustomerRequest("Nguyễn Văn A", email, phone, Password, HasConsented: true, rememberMe));

    public async Task<HttpClient> CreateSignedInCustomerAsync()
    {
        var client = CreateHttpsClient();
        using var response = await RegisterAsync(client, NewEmail());
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return client;
    }

    public async Task<int> CreateProductAsync()
    {
        var number = Interlocked.Increment(ref _lastNumber);
        int categoryId;
        int brandId;
        await using (var scope = Services.CreateAsyncScope())
        {
            var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
            var slug = $"account-{Guid.NewGuid():N}";
            var category = new Category
            {
                IsActive = true,
                Translations =
                {
                    new CategoryTranslation { Language = Language.Vi, Name = slug, Slug = slug },
                    new CategoryTranslation { Language = Language.En, Name = slug, Slug = slug },
                },
            };
            var brand = new Brand { Name = slug, Slug = slug };
            context.AddRange(category, brand);
            await context.SaveChangesAsync();
            categoryId = category.Id;
            brandId = brand.Id;
        }

        using var administrator = await CreateSignedInClientAsync(RoleNames.Administrator);
        var request = new SaveProductRequest(
            $"ACC-{number:D4}",
            categoryId,
            brandId,
            10,
            12,
            false,
            true,
            Price,
            40m,
            [],
            new($"Sản phẩm tài khoản {number}", $"san-pham-tai-khoan-{number}", string.Empty),
            new($"Account product {number}", $"account-product-{number}", string.Empty));
        using var response = await administrator.PostAsJsonAsync(new Uri("/api/admin/products", UriKind.Relative), request);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<ProductDto>())!.Id;
    }
}
