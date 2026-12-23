using System.ComponentModel.DataAnnotations;

namespace Shop.Application.Customers;

public sealed record CreateCustomerNoteRequest(string? Phone, string? Email, [Required, MaxLength(2000)] string Text, DateOnly? FollowUpOn);
