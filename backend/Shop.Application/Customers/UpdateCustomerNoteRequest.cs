using System.ComponentModel.DataAnnotations;

namespace Shop.Application.Customers;

public sealed record UpdateCustomerNoteRequest([Required, MaxLength(2000)] string Text, DateOnly? FollowUpOn, bool Done, [Required, MinLength(1)] byte[] Version);
