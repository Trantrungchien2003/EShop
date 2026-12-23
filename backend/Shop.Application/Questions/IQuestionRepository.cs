using Shop.Application.Common;
using Shop.Domain.Questions;

namespace Shop.Application.Questions;

public interface IQuestionRepository
{
    Task<bool> VisibleAsync(int productId, CancellationToken ct);
    Task<bool> ExistsAsync(Guid requestId, CancellationToken ct);
    Task AddAsync(ProductQuestion question, CancellationToken ct);
    Task<PagedResult<QuestionDto>?> ListAsync(int productId, int page, int pageSize, CancellationToken ct);
    Task<PagedResult<AdminQuestionDto>> SearchAsync(AdminQuestionQuery query, CancellationToken ct);
    Task<ProductQuestion?> FindAsync(int id, CancellationToken ct);
    Task<AdminQuestionDto?> SaveAsync(int id, CancellationToken ct);
}
