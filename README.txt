# AWS Serverless Webhook → SQS → DynamoDB (Node.js)

This project demonstrates an event-driven serverless architecture on AWS.

## What it does
- Exposes a public HTTP endpoint: `POST /webhook`
- The webhook request is accepted quickly and pushed to an SQS queue
- A processor Lambda is triggered by SQS and stores the event into DynamoDB
- Logs are available in CloudWatch

## Architecture (high level)
Client (webhook sender)
→ API Gateway
→ Lambda: webhookHandler
→ SQS queue
→ Lambda: processor
→ DynamoDB table

## AWS Services used
- **API Gateway**: public HTTP endpoint
- **AWS Lambda**: runs Node.js code without managing servers
- **SQS**: queue to decouple HTTP receiving from background processing
- **DynamoDB**: NoSQL database to store processed events
- **CloudWatch**: logs and monitoring

## Deploy (AWS SAM)
Prerequisites:
- AWS CLI configured
- AWS SAM CLI installed
- Node.js installed

Build and deploy:
```bash
sam build
sam deploy --guided
After deploy, CloudFormation outputs include:

WebhookUrl (POST endpoint)

Test (PowerShell)
Invoke-RestMethod -Method Post `
  -Uri "<WebhookUrl>" `
  -ContentType "application/json" `
  -Body '{"event":"hello","user":"toni"}'
Expected response:

{"ok":true}
Verify DynamoDB (AWS CLI)
List tables:

aws dynamodb list-tables
Scan the processed events table (use the table name you see in list-tables):

aws dynamodb scan --table-name <TABLE_NAME> --max-items 5
You should see an item containing payload.event and payload.user.

Logs
CloudWatch log groups (names vary by stack):

/aws/lambda/<stack>-webhookHandler

/aws/lambda/<stack>-processor