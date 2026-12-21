using System.Text.RegularExpressions;
using System.Xml.Linq;

namespace Shop.Tests.Architecture;

public partial class CleanArchitectureTests
{
    private static readonly string[] _projects =
        ["Shop.Domain", "Shop.Application", "Shop.Infrastructure", "Shop.Api", "Shop.Tests"];

    private static readonly string _backendPath = FindBackendPath();

    [Theory]
    [InlineData("Shop.Domain")]
    [InlineData("Shop.Application", "Shop.Domain")]
    [InlineData("Shop.Infrastructure", "Shop.Application", "Shop.Domain")]
    [InlineData("Shop.Api", "Shop.Application", "Shop.Infrastructure")]
    public void ProjectReferencesPointInward(string project, params string[] allowed)
    {
        var references = ReadIncludes(project, "ProjectReference")
            .Select(path => Path.GetFileNameWithoutExtension(path.Replace('\\', '/')));

        Assert.Empty(references.Except(allowed));
    }

    [Fact]
    public void DomainHasNoPackages()
    {
        Assert.Empty(ReadIncludes("Shop.Domain", "PackageReference"));
        Assert.Empty(ReadIncludes("Shop.Domain", "FrameworkReference"));
    }

    [Fact]
    public void ApplicationDoesNotUseEntityFrameworkOrAspNetCore()
    {
        var forbidden = ReadIncludes("Shop.Application", "PackageReference")
            .Concat(ReadIncludes("Shop.Application", "FrameworkReference"))
            .Where(name => name.Contains("EntityFrameworkCore", StringComparison.OrdinalIgnoreCase)
                || name.Contains("AspNetCore", StringComparison.OrdinalIgnoreCase));

        Assert.Empty(forbidden);
    }

    [Fact]
    public void OnlyProgramUsesInfrastructureInApi()
    {
        var offenders = SourceFiles("Shop.Api")
            .Where(file => Path.GetFileName(file) != "Program.cs")
            .Where(file => File.ReadAllText(file).Contains("Shop.Infrastructure", StringComparison.Ordinal))
            .Select(RelativePath);

        Assert.Empty(offenders);
    }

    [Fact]
    public void EachFileIsNamedAfterItsOnlyTopLevelType()
    {
        var offenders = _projects
            .SelectMany(SourceFiles)
            .Where(file => Path.GetFileName(file) != "Program.cs")
            .Where(file =>
            {
                var types = TopLevelType().Matches(File.ReadAllText(file))
                    .Select(match => match.Groups["name"].Value)
                    .ToArray();
                return types.Length != 1 || types[0] != Path.GetFileNameWithoutExtension(file);
            })
            .Select(RelativePath);

        Assert.Empty(offenders);
    }

    // Top-level types start at column 0 because namespaces are file-scoped.
    [GeneratedRegex(
        @"^(?:(?:public|internal|file|static|abstract|sealed|partial|readonly|ref|unsafe)\s+)*(?:record\s+class|record\s+struct|class|record|struct|interface|enum)\s+(?<name>\w+)",
        RegexOptions.Multiline | RegexOptions.ExplicitCapture)]
    private static partial Regex TopLevelType();

    private static string[] ReadIncludes(string project, string element) =>
        [.. XDocument.Load(Path.Combine(_backendPath, project, $"{project}.csproj"))
            .Descendants(element)
            .Select(item => (string?)item.Attribute("Include") ?? string.Empty)];

    private static IEnumerable<string> SourceFiles(string project)
    {
        var root = Path.Combine(_backendPath, project);
        return Directory.EnumerateFiles(root, "*.cs", SearchOption.AllDirectories)
            .Where(file => !Path.GetRelativePath(root, file)
                .Split(Path.DirectorySeparatorChar)
                .Any(part => part is "bin" or "obj" or "Migrations"));
    }

    private static string RelativePath(string file) => Path.GetRelativePath(_backendPath, file);

    private static string FindBackendPath()
    {
        for (var folder = new DirectoryInfo(AppContext.BaseDirectory); folder is not null; folder = folder.Parent)
        {
            if (File.Exists(Path.Combine(folder.FullName, "Shop.slnx")))
            {
                return folder.FullName;
            }
        }

        throw new InvalidOperationException("Shop.slnx was not found above the test output folder.");
    }
}
