#!/usr/bin/env bash
# Deploys the web build to an S3 + CloudFront + Route 53 setup in AWS.
#
# Required env vars (see .env.example):
#   DEPLOY_DOMAIN        e.g. example.com
#   DEPLOY_BUCKET        S3 bucket name (often same as DEPLOY_DOMAIN)
#   DEPLOY_REGION        defaults to us-east-1 if unset
#
# On first run the script provisions the bucket, ACM cert, CloudFront
# distribution, OAI, and Route 53 records. Subsequent runs just sync and
# invalidate.
set -euo pipefail

DOMAIN="${DEPLOY_DOMAIN:?DEPLOY_DOMAIN is required}"
BUCKET="${DEPLOY_BUCKET:?DEPLOY_BUCKET is required}"
REGION="${DEPLOY_REGION:-us-east-1}"

echo "=== Building ==="
npm run build:web

# --- S3 ---
if aws s3api head-bucket --bucket "$BUCKET" 2>/dev/null; then
  echo "=== S3 bucket '$BUCKET' already exists ==="
else
  echo "=== Creating S3 bucket '$BUCKET' ==="
  aws s3api create-bucket --bucket "$BUCKET" --region "$REGION"
  aws s3api put-public-access-block --bucket "$BUCKET" \
    --public-access-block-configuration \
    "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true"
fi

# --- ACM Certificate (must be us-east-1 for CloudFront) ---
CERT_ARN=$(aws acm list-certificates --region us-east-1 \
  --query "CertificateSummaryList[?DomainName=='${DOMAIN}'].CertificateArn" \
  --output text)

if [ -z "$CERT_ARN" ] || [ "$CERT_ARN" = "None" ]; then
  echo "=== Requesting ACM certificate for ${DOMAIN} ==="
  CERT_ARN=$(aws acm request-certificate --region us-east-1 \
    --domain-name "$DOMAIN" \
    --validation-method DNS \
    --query "CertificateArn" --output text)
  echo "Certificate ARN: $CERT_ARN"

  echo "Waiting for validation details..."
  sleep 5

  VALIDATION=$(aws acm describe-certificate --region us-east-1 \
    --certificate-arn "$CERT_ARN" \
    --query "Certificate.DomainValidationOptions[0].ResourceRecord")
  VAL_NAME=$(echo "$VALIDATION" | python3 -c "import sys,json; print(json.load(sys.stdin)['Name'])")
  VAL_VALUE=$(echo "$VALIDATION" | python3 -c "import sys,json; print(json.load(sys.stdin)['Value'])")

  ZONE_ID=$(aws route53 list-hosted-zones-by-name --dns-name "$DOMAIN" \
    --query "HostedZones[0].Id" --output text | sed 's|/hostedzone/||')

  echo "=== Creating DNS validation record in Route 53 ==="
  aws route53 change-resource-record-sets --hosted-zone-id "$ZONE_ID" \
    --change-batch "{
      \"Changes\": [{
        \"Action\": \"UPSERT\",
        \"ResourceRecordSet\": {
          \"Name\": \"${VAL_NAME}\",
          \"Type\": \"CNAME\",
          \"TTL\": 300,
          \"ResourceRecords\": [{\"Value\": \"${VAL_VALUE}\"}]
        }
      }]
    }"

  echo "=== Waiting for certificate validation (this can take a few minutes) ==="
  aws acm wait certificate-validated --region us-east-1 --certificate-arn "$CERT_ARN"
  echo "Certificate validated."
else
  echo "=== ACM certificate already exists: $CERT_ARN ==="
fi

# --- CloudFront OAI ---
OAI_ID=$(aws cloudfront list-cloud-front-origin-access-identities \
  --query "CloudFrontOriginAccessIdentityList.Items[?Comment=='${BUCKET}'].Id" \
  --output text)

if [ -z "$OAI_ID" ] || [ "$OAI_ID" = "None" ]; then
  echo "=== Creating CloudFront Origin Access Identity ==="
  OAI_RESULT=$(aws cloudfront create-cloud-front-origin-access-identity \
    --cloud-front-origin-access-identity-config "{
      \"CallerReference\": \"${BUCKET}-$(date +%s)\",
      \"Comment\": \"${BUCKET}\"
    }")
  OAI_ID=$(echo "$OAI_RESULT" | python3 -c "import sys,json; print(json.load(sys.stdin)['CloudFrontOriginAccessIdentity']['Id'])")
  OAI_S3=$(echo "$OAI_RESULT" | python3 -c "import sys,json; print(json.load(sys.stdin)['CloudFrontOriginAccessIdentity']['S3CanonicalUserId'])")
else
  OAI_S3=$(aws cloudfront get-cloud-front-origin-access-identity --id "$OAI_ID" \
    --query "CloudFrontOriginAccessIdentity.S3CanonicalUserId" --output text)
fi
echo "OAI ID: $OAI_ID"

# --- CloudFront Distribution ---
DIST_ID=$(aws cloudfront list-distributions \
  --query "DistributionList.Items[?Aliases.Items[?contains(@,'${DOMAIN}')]].Id" \
  --output text)

if [ -z "$DIST_ID" ] || [ "$DIST_ID" = "None" ]; then
  echo "=== Creating CloudFront distribution ==="
  DIST_ID=$(aws cloudfront create-distribution \
    --distribution-config "{
      \"CallerReference\": \"${DOMAIN}-$(date +%s)\",
      \"Aliases\": {
        \"Quantity\": 1,
        \"Items\": [\"${DOMAIN}\"]
      },
      \"DefaultRootObject\": \"index.html\",
      \"Origins\": {
        \"Quantity\": 1,
        \"Items\": [{
          \"Id\": \"S3-${BUCKET}\",
          \"DomainName\": \"${BUCKET}.s3.${REGION}.amazonaws.com\",
          \"S3OriginConfig\": {
            \"OriginAccessIdentity\": \"origin-access-identity/cloudfront/${OAI_ID}\"
          }
        }]
      },
      \"DefaultCacheBehavior\": {
        \"TargetOriginId\": \"S3-${BUCKET}\",
        \"ViewerProtocolPolicy\": \"redirect-to-https\",
        \"AllowedMethods\": {
          \"Quantity\": 2,
          \"Items\": [\"GET\", \"HEAD\"],
          \"CachedMethods\": {
            \"Quantity\": 2,
            \"Items\": [\"GET\", \"HEAD\"]
          }
        },
        \"ForwardedValues\": {
          \"QueryString\": false,
          \"Cookies\": { \"Forward\": \"none\" }
        },
        \"MinTTL\": 0,
        \"DefaultTTL\": 86400,
        \"MaxTTL\": 31536000,
        \"Compress\": true
      },
      \"CustomErrorResponses\": {
        \"Quantity\": 2,
        \"Items\": [{
          \"ErrorCode\": 403,
          \"ResponsePagePath\": \"/index.html\",
          \"ResponseCode\": \"200\",
          \"ErrorCachingMinTTL\": 0
        },{
          \"ErrorCode\": 404,
          \"ResponsePagePath\": \"/index.html\",
          \"ResponseCode\": \"200\",
          \"ErrorCachingMinTTL\": 0
        }]
      },
      \"ViewerCertificate\": {
        \"ACMCertificateArn\": \"${CERT_ARN}\",
        \"SSLSupportMethod\": \"sni-only\",
        \"MinimumProtocolVersion\": \"TLSv1.2_2021\"
      },
      \"Comment\": \"${DOMAIN} static site\",
      \"Enabled\": true,
      \"HttpVersion\": \"http2\",
      \"PriceClass\": \"PriceClass_100\"
    }" --query "Distribution.Id" --output text)
  echo "Distribution created: $DIST_ID"

  CF_DOMAIN=$(aws cloudfront get-distribution --id "$DIST_ID" \
    --query "Distribution.DomainName" --output text)

  echo "=== Setting S3 bucket policy for CloudFront OAI access ==="
  aws s3api put-bucket-policy --bucket "$BUCKET" \
    --policy "{
      \"Version\": \"2012-10-17\",
      \"Statement\": [{
        \"Sid\": \"AllowCloudFrontOAI\",
        \"Effect\": \"Allow\",
        \"Principal\": {
          \"CanonicalUser\": \"${OAI_S3}\"
        },
        \"Action\": \"s3:GetObject\",
        \"Resource\": \"arn:aws:s3:::${BUCKET}/*\"
      }]
    }"

  ZONE_ID=${ZONE_ID:-$(aws route53 list-hosted-zones-by-name --dns-name "$DOMAIN" \
    --query "HostedZones[0].Id" --output text | sed 's|/hostedzone/||')}

  echo "=== Creating Route 53 alias record ==="
  aws route53 change-resource-record-sets --hosted-zone-id "$ZONE_ID" \
    --change-batch "{
      \"Changes\": [{
        \"Action\": \"UPSERT\",
        \"ResourceRecordSet\": {
          \"Name\": \"${DOMAIN}\",
          \"Type\": \"A\",
          \"AliasTarget\": {
            \"HostedZoneId\": \"Z2FDTNDATAQYW2\",
            \"DNSName\": \"${CF_DOMAIN}\",
            \"EvaluateTargetHealth\": false
          }
        }
      }]
    }"
else
  echo "=== CloudFront distribution already exists: $DIST_ID ==="
fi

# --- Deploy files ---
echo "=== Syncing files to S3 ==="
aws s3 sync dist/ "s3://${BUCKET}" --delete \
  --cache-control "public,max-age=31536000,immutable" \
  --exclude "index.html"
aws s3 cp dist/index.html "s3://${BUCKET}/index.html" \
  --cache-control "no-cache,no-store,must-revalidate"

echo "=== Invalidating CloudFront cache ==="
aws cloudfront create-invalidation --distribution-id "$DIST_ID" --paths "/*" \
  --query "Invalidation.Id" --output text

echo ""
echo "=== Done! ==="
echo "Site will be live at https://${DOMAIN}"
echo "(CloudFront distribution may take a few minutes to deploy on first run)"
