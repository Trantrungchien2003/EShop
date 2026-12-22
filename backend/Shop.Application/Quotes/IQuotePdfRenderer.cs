namespace Shop.Application.Quotes;

/// <summary>Turns a calculated quote into a PDF file.</summary>
public interface IQuotePdfRenderer
{
    byte[] Render(QuoteDocument quote);
}
