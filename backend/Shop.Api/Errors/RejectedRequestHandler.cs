using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Shop.Application.Articles;
using Shop.Application.Chats;
using Shop.Application.Common;
using Shop.Application.Leads;
using Shop.Application.Orders;
using Shop.Application.Payments;
using Shop.Application.Stock;
using Shop.Application.Users;
using Shop.Application.Wishlists;

namespace Shop.Api.Errors;

/// <summary>
/// Turns the exceptions for requests that cannot be saved into problem details that name the fields to change.
/// </summary>
public class RejectedRequestHandler(IProblemDetailsService problemDetails) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        ProblemDetails? problem = exception switch
        {
            ArticleImageConflictException conflict => new()
            {
                Status = StatusCodes.Status409Conflict,
                Extensions = { ["reason"] = conflict.Reason },
            },
            InvalidValueException invalid => new()
            {
                Status = StatusCodes.Status400BadRequest,
                Extensions = { ["errors"] = invalid.Errors },
            },
            DuplicateValueException duplicate => new()
            {
                Status = StatusCodes.Status409Conflict,
                Extensions = { ["fields"] = duplicate.Fields },
            },
            OrderRejectedException rejected => new()
            {
                Status = StatusCodes.Status409Conflict,
                Extensions =
                {
                    ["reason"] = FormatRejectionReason(rejected.Reason),
                    ["cart"] = rejected.Cart,
                },
            },
            MissingSerialsException missing => new()
            {
                Status = StatusCodes.Status409Conflict,
                Extensions = { ["reason"] = "missingSerials", ["items"] = missing.Items },
            },
            SerialConflictException conflict => new()
            {
                Status = StatusCodes.Status409Conflict,
                Extensions = { ["reason"] = conflict.Reason, ["serialNumbers"] = conflict.SerialNumbers },
            },
            OrderNotConfirmedException => new()
            {
                Status = StatusCodes.Status409Conflict,
                Extensions = { ["reason"] = "orderNotConfirmed" },
            },
            InsufficientStockException insufficientStock => new()
            {
                Status = StatusCodes.Status409Conflict,
                Extensions =
                {
                    ["reason"] = "notEnoughStock",
                    ["items"] = insufficientStock.Items,
                },
            },
            LeadAlreadyConvertedException => new()
            {
                Status = StatusCodes.Status409Conflict,
                Extensions =
                {
                    ["reason"] = "alreadyConverted",
                },
            },
            DeleteConflictException conflict => new()
            {
                Status = StatusCodes.Status409Conflict,
                Extensions = { ["reason"] = conflict.Reason },
            },
            LastAdministratorException => new()
            {
                Status = StatusCodes.Status409Conflict,
                Extensions =
                {
                    ["reason"] = "lastAdministrator",
                },
            },
            ChatLimitReachedException => new()
            {
                Status = StatusCodes.Status429TooManyRequests,
                Extensions =
                {
                    ["reason"] = "messageLimit",
                },
            },
            PaymentNotAvailableException => new()
            {
                Status = StatusCodes.Status409Conflict,
                Extensions =
                {
                    ["reason"] = "notPayable",
                },
            },
            WishlistFullException => new()
            {
                Status = StatusCodes.Status409Conflict,
                Extensions = { ["reason"] = "wishlistFull" },
            },
            OutdatedVersionException => new() { Status = StatusCodes.Status412PreconditionFailed },
            _ => null,
        };
        if (problem is null)
        {
            return false;
        }

        if (exception is OrderRejectedException { Reason: OrderRejectionReason.DiscountCode } rejection)
        {
            problem.Extensions["discountCodeError"] = rejection.Cart.DiscountCodeError;
        }

        problem.Title = exception.Message;
        httpContext.Response.StatusCode = problem.Status!.Value;
        return await problemDetails.TryWriteAsync(
            new ProblemDetailsContext { HttpContext = httpContext, ProblemDetails = problem });
    }

    private static string FormatRejectionReason(OrderRejectionReason reason) => reason switch
    {
        OrderRejectionReason.ItemsUnavailable => "itemsUnavailable",
        OrderRejectionReason.DiscountCode => "discountCode",
        OrderRejectionReason.PriceChanged => "priceChanged",
        _ => throw new ArgumentOutOfRangeException(nameof(reason), reason, null),
    };
}
