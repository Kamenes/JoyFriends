# Security

## Model credentials

Joy Friends reads model credentials from `.env.local` at runtime. That file is ignored by Git and must never be committed, attached to an issue, or included in a public release.

Use `.env.example` as the configuration template. Each developer should provide their own credential locally or inject it through the secret-management system used by their deployment platform.

If a credential is exposed:

1. revoke or rotate it with the model provider immediately;
2. remove it from the current working tree;
3. purge it from Git history before publishing another revision;
4. review provider usage for unexpected requests.

## Reporting a vulnerability

Please avoid posting credentials or exploit details in a public issue. Contact the repository owner privately with a concise description, affected files or routes, and reproduction steps.

