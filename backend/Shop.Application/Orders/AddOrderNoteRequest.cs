using System.ComponentModel.DataAnnotations;
using Shop.Domain.Orders;

namespace Shop.Application.Orders;

public sealed record AddOrderNoteRequest(
    [Required, MaxLength(Order.MaxNoteLength)] string Note);
