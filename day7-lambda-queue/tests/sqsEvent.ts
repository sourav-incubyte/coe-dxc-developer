import type { SQSEvent, SQSRecord } from 'aws-lambda'

// A realistic SQS record: tests only say what matters (messageId and body), the rest is filled in
export function message(messageId: string, body: string): SQSRecord {
  return {
    messageId,
    receiptHandle: `receipt-${messageId}`,
    body,
    attributes: {
      ApproximateReceiveCount: '1',
      SentTimestamp: '1767225600000',
      SenderId: 'TEST-SENDER',
      ApproximateFirstReceiveTimestamp: '1767225600000',
    },
    messageAttributes: {},
    md5OfBody: 'not-checked-in-tests',
    eventSource: 'aws:sqs',
    eventSourceARN: 'arn:aws:sqs:us-east-1:000000000000:eligibility-requests',
    awsRegion: 'us-east-1',
  }
}

export function sqsEvent(...records: SQSRecord[]): SQSEvent {
  return { Records: records }
}
