output "ec2_public_ip" {
  description = "Public IP of the backend API EC2 instance"
  value       = aws_eip.api.public_ip
}

output "ec2_instance_id" {
  description = "EC2 instance ID"
  value       = aws_instance.api.id
}

output "rds_endpoint" {
  description = "RDS PostgreSQL endpoint"
  value       = aws_db_instance.postgres.address
}

output "rds_connection_string" {
  description = "Full DATABASE_URL for Prisma"
  value       = "postgresql://${var.db_username}:${var.db_password}@${aws_db_instance.postgres.address}:5432/${var.db_name}?schema=public"
  sensitive   = true
}

output "s3_bucket_name" {
  description = "S3 bucket for dashboard assets"
  value       = aws_s3_bucket.dashboard.bucket
}

output "cloudfront_distribution_id" {
  description = "CloudFront distribution ID (for cache invalidation)"
  value       = aws_cloudfront_distribution.dashboard.id
}

output "cloudfront_domain" {
  description = "CloudFront domain name"
  value       = aws_cloudfront_distribution.dashboard.domain_name
}

output "api_url" {
  description = "API staging URL"
  value       = "https://api-${var.environment}.${var.domain_name}"
}

output "dashboard_url" {
  description = "Dashboard staging URL"
  value       = "https://dashboard-${var.environment}.${var.domain_name}"
}

output "route53_nameservers" {
  description = "Route53 name servers (set these at your domain registrar)"
  value       = aws_route53_zone.main.name_servers
}
