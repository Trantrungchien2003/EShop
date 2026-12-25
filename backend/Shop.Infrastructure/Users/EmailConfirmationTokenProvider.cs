using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Shop.Infrastructure.Users;

internal sealed class EmailConfirmationTokenProvider(
    IDataProtectionProvider protection,
    IOptionsMonitor<DataProtectionTokenProviderOptions> options,
    ILogger<DataProtectorTokenProvider<User>> logger)
    : DataProtectorTokenProvider<User>(protection, Microsoft.Extensions.Options.Options.Create(options.Get(nameof(EmailConfirmationTokenProvider))), logger);
