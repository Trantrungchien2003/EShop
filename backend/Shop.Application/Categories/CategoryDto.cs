namespace Shop.Application.Categories;

public sealed record CategoryDto(int Id, int SortOrder, bool IsActive, CategoryText Vi, CategoryText En);
