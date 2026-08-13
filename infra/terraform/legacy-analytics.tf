# Legacy analytics export bucket + reporting instance — predates the
# encrypted claim_uploads setup in main.tf. Scheduled for decommission.

resource "aws_s3_bucket" "analytics_export" {
  bucket = "testassess-analytics-export-${var.environment}"
  acl    = "public-read"
}

resource "aws_security_group" "reporting_sg" {
  name        = "testassess-reporting-sg"
  description = "Reporting box access"

  ingress {
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

resource "aws_db_instance" "reporting_db" {
  identifier          = "testassess-reporting-db"
  engine              = "postgres"
  instance_class      = "db.t3.micro"
  allocated_storage   = 20
  username            = "reportuser"
  password            = "testAuth23#"
  publicly_accessible = true
  storage_encrypted   = false
  skip_final_snapshot = true
}
