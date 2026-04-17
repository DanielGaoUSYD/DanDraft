# Deploy to Azure &mdash; deferred

> Status: **not implemented in this bootstrap.** This document records the agreed direction so the next iteration can start without re-deciding.

## Agreed direction

- **Compute**: Azure Container Apps (ACA) for both the `frontend` (nginx image from [`frontend/Dockerfile`](../frontend/Dockerfile)) and the `backend` (Node image from [`backend/Dockerfile`](../backend/Dockerfile)). Both images are production-ready already.
- **Registry**: Azure Container Registry (ACR) in the same resource group.
- **Environments**: two Container Apps environments, `cas-test` and `cas-prod`, behind GitHub Environments for approval gating on production.
- **CI/CD**: a `.github/workflows/deploy.yml` that:
  1. Logs in via OIDC federated credentials (no long-lived secrets).
  2. Builds both images and pushes to ACR with the commit SHA as tag.
  3. Runs `az containerapp update --image ...` against each app.

## Outstanding decisions

### 1. Production MongoDB

Not provisioned here. Pick one before the first real deploy:

| Option                              | Pros                                                           | Cons                                                |
|-------------------------------------|----------------------------------------------------------------|-----------------------------------------------------|
| Azure Cosmos DB for MongoDB (vCore) | Native Azure, managed, Mongo 6 wire-compatible                 | Cost, some Mongo features missing                   |
| MongoDB Atlas (on Azure)            | Full MongoDB, first-class tooling, network peering to Azure    | External vendor, separate billing                   |
| Self-hosted Mongo container on ACA  | Cheapest, matches local                                        | Not production-grade, operational burden is ours    |

Whichever is chosen, the backend only needs a `MONGO_URI` secret in each environment.

### 2. Ingress shape

- Default: both apps get external ingress on their ACA FQDNs.
- Nicer: custom domain + TLS on the frontend only; backend ingress `internal` and called via the ACA environment's DNS from the frontend's nginx. Decide when we add a real domain.

## What to build when we pick this up

1. `infra/bootstrap-azure.sh` &mdash; idempotent `az` script: RG, ACR, Log Analytics workspace, ACA environment, two container apps. Parameterised by `<env-name>`.
2. `.github/workflows/deploy.yml` &mdash; build/push/update as above, triggered on `push` to `main` (test) and manual dispatch (prod).
3. GitHub Environments `cas-test` and `cas-prod` with the required secrets / variables: `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID`, `ACR_NAME`, `RG_NAME`, `MONGO_URI`.
4. Document custom-domain + TLS setup once a domain is available.

Until then, `README.md` only advertises local deployment.
