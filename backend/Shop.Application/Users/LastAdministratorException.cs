namespace Shop.Application.Users;

/// <summary>
/// The last unlocked administrator cannot be locked or lose the Administrator role.
/// The API answers 409 with reason "lastAdministrator".
/// </summary>
public class LastAdministratorException : Exception
{
    public LastAdministratorException()
        : base("The last unlocked administrator cannot be locked or lose the Administrator role.")
    {
    }

    public LastAdministratorException(string message)
        : base(message)
    {
    }

    public LastAdministratorException(string message, Exception innerException)
        : base(message, innerException)
    {
    }
}
