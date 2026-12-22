using System.Reflection;
using Microsoft.AspNetCore.Mvc;
using Shop.Api.Controllers;
using Shop.Application.Products;

namespace Shop.Tests.Api.Controllers;

public class ProductSlugTests
{
    [Fact]
    public void LiteralProductGetRoutesAreReserved()
    {
        var routes = typeof(ProductsController).GetMethods()
            .SelectMany(method => method.GetCustomAttributes<HttpGetAttribute>())
            .Select(attribute => attribute.Template)
            .OfType<string>()
            .Where(template => template.Length > 0 && !template.Contains('{'));

        Assert.Equal(routes.Order(StringComparer.Ordinal), ProductSlugs.Reserved.Order(StringComparer.Ordinal));
    }
}
