terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = var.aws_region
}

variable "aws_region" {
  default = "us-east-1"
}

variable "environment" {
  default = "dev"
}

# Original claim-form uploads (retained for audit/reprocessing), encrypted
# and private by default.
resource "aws_s3_bucket" "claim_uploads" {
  bucket = "testassess-claim-uploads-${var.environment}"
}

resource "aws_s3_bucket_public_access_block" "claim_uploads" {
  bucket                  = aws_s3_bucket.claim_uploads.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_server_side_encryption_configuration" "claim_uploads" {
  bucket = aws_s3_bucket.claim_uploads.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "aws:kms"
    }
  }
}

resource "aws_s3_bucket_versioning" "claim_uploads" {
  bucket = aws_s3_bucket.claim_uploads.id
  versioning_configuration {
    status = "Enabled"
  }
}

# Managed PostgreSQL datastore for claim records (see db/schema.sql for the
# table this instance is expected to hold).
resource "aws_db_subnet_group" "claims" {
  name       = "testassess-claims-${var.environment}"
  subnet_ids = var.private_subnet_ids
}

resource "aws_security_group" "postgres" {
  name   = "testassess-postgres-${var.environment}"
  vpc_id = var.vpc_id

  ingress {
    from_port       = 5432
    to_port         = 5432
    protocol        = "tcp"
    security_groups = var.app_security_group_ids
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

resource "aws_db_instance" "claims" {
  identifier               = "testassess-claims-${var.environment}"
  engine                   = "postgres"
  engine_version           = "16"
  instance_class           = var.environment == "prod" ? "db.t3.medium" : "db.t3.micro"
  allocated_storage        = 20
  storage_encrypted        = true
  db_name                  = "testassess"
  username                 = "testassess_admin"
  password                 = var.postgres_master_password
  db_subnet_group_name     = aws_db_subnet_group.claims.name
  vpc_security_group_ids   = [aws_security_group.postgres.id]
  publicly_accessible      = false
  backup_retention_period  = var.environment == "prod" ? 7 : 1
  skip_final_snapshot      = var.environment != "prod"
  deletion_protection      = var.environment == "prod"
}

variable "vpc_id" {
  type        = string
  description = "VPC the Postgres instance and its security group live in"
}

variable "private_subnet_ids" {
  type        = list(string)
  description = "Private subnet IDs for the Postgres instance"
}

variable "app_security_group_ids" {
  type        = list(string)
  description = "Security group IDs (backend service) allowed to reach Postgres on 5432"
}

variable "postgres_master_password" {
  type        = string
  sensitive   = true
  description = "Master password for the Postgres instance — supply via TF_VAR_postgres_master_password or a secrets backend, never committed."
}
