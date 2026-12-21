using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Infrastructure;

namespace Shop.Api.Errors;

/// <summary>Answers 400 with the errors under the field names of the JSON: vi.slug, not Vi.Slug.</summary>
public static class InvalidModelResponse
{
    public static IActionResult Create(ActionContext context)
    {
        var problem = context.HttpContext.RequestServices.GetRequiredService<ProblemDetailsFactory>()
            .CreateValidationProblemDetails(context.HttpContext, context.ModelState);
        problem.Errors = problem.Errors.ToDictionary(error => ToJsonName(error.Key), error => error.Value);
        return new BadRequestObjectResult(problem) { ContentTypes = { "application/problem+json" } };
    }

    private static string ToJsonName(string field) =>
        string.Join('.', field.Split('.').Select(JsonNamingPolicy.CamelCase.ConvertName));
}
