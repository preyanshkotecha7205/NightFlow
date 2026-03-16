# Nightflow AWS Infrastructure

Terraform configuration for provisioning the Nightflow staging and production environments on AWS.

## Architecture

```
Route53 (nightflow.app)
  ├── api.nightflow.app       → EC2 (Node.js backend)
  ├── dashboard.nightflow.app → S3 + CloudFront (React SPA)
  └── nightflow.app           → Vercel/Amplify (Next.js SSR)

EC2 Instance ──→ RDS PostgreSQL (Private Subnet)
```

## Prerequisites

1. Install [Terraform](https://developer.hashicorp.com/terraform/install) (v1.5+)
2. Configure AWS CLI: `aws configure`
3. Register domain `nightflow.app` in Route53 (or update `domain_name` variable)

## Usage

```bash
cd nightflow/infra

# Initialize Terraform
terraform init

# Preview changes
terraform plan -var-file="staging.tfvars"

# Apply infrastructure
terraform apply -var-file="staging.tfvars"

# Destroy (when done testing)
terraform destroy -var-file="staging.tfvars"
```

## Outputs

After `terraform apply`, you'll get:
- EC2 public IP
- RDS endpoint
- S3 bucket name
- CloudFront distribution URL
- Route53 name servers
