using Api.Services.Interfaces;
using FirebaseAdmin;
using FirebaseAdmin.Auth;
using Google.Apis.Auth.OAuth2;

namespace Api.Services.Implementations
{
    public class FirebaseAuthService : IFirebaseAuthService
    {
        private readonly FirebaseApp _firebaseApp;

        public FirebaseAuthService(IConfiguration configuration)
        {
            // Initialize Firebase Admin SDK if it hasn't been already
            if (FirebaseApp.DefaultInstance == null)
            {
                var credentialsPath =
                    configuration["Firebase:CredentialsPath"]
                    ?? throw new InvalidOperationException(
                        "Firebase:CredentialsPath configuration is missing"
                    );

                _firebaseApp = FirebaseApp.Create(
                    new AppOptions { Credential = GoogleCredential.FromFile(credentialsPath) }
                );
            }
            else
            {
                _firebaseApp = FirebaseApp.DefaultInstance;
            }
        }

        public async Task<FirebaseUser?> VerifyTokenAsync(string token)
        {
            if (string.IsNullOrWhiteSpace(token))
            {
                return null;
            }

            try
            {
                var decodedToken = await FirebaseAuth
                    .GetAuth(_firebaseApp)
                    .VerifyIdTokenAsync(token);

                var email = decodedToken.Claims.TryGetValue("email", out var emailClaim)
                    ? emailClaim?.ToString()?.Trim() ?? string.Empty
                    : string.Empty;

                // Accounts without an email address cannot be mapped to a local user.
                if (string.IsNullOrWhiteSpace(email))
                {
                    return null;
                }

                // Report verification status so the controller can ask the user to verify;
                // unverified tokens must never be signed in.
                var emailVerified =
                    decodedToken.Claims.TryGetValue("email_verified", out var verified)
                    && verified is bool isVerified
                    && isVerified;

                return new FirebaseUser
                {
                    Uid = decodedToken.Uid,
                    Email = email,
                    DisplayName = decodedToken.Claims.TryGetValue("name", out var name)
                        ? name?.ToString()
                        : null,
                    EmailVerified = emailVerified,
                };
            }
            catch (Exception)
            {
                return null;
            }
        }
    }
}
