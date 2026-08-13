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

# Managed MongoDB-compatible datastore (DocumentDB) for claim records.
resource "aws_docdb_subnet_group" "claims" {
  name       = "testassess-claims-${var.environment}"
  subnet_ids = var.private_subnet_ids
}

resource "aws_docdb_cluster" "claims" {
  cluster_identifier      = "testassess-claims-${var.environment}"
  engine                  = "docdb"
  master_username         = "testassess_admin"
  master_password         = var.docdb_master_password
  storage_encrypted       = true
  skip_final_snapshot     = var.environment != "prod"
  db_subnet_group_name    = aws_docdb_subnet_group.claims.name
  deletion_protection     = var.environment == "prod"
}

variable "private_subnet_ids" {
  type        = list(string)
  description = "Private subnet IDs for the DocumentDB cluster"
}

variable "docdb_master_password" {
  type        = string
  sensitive   = true
  description = "Master password for the DocumentDB cluster — supply via TF_VAR_docdb_master_password or a secrets backend, never committed."
}
