import { sendMessageSchema } from './conversations.dto';

describe('message schema', () => {
  it('trims the text', () => {
    expect(sendMessageSchema.parse({ text: '  hello ' }).text).toBe('hello');
  });

  it.each(['', '   ', 'x'.repeat(2001)])('rejects %j', (text) => {
    expect(sendMessageSchema.safeParse({ text }).success).toBe(false);
  });

  it('does not let a client choose the sender', () => {
    const message = { text: 'hello', senderId: 'someone-else' };
    expect(sendMessageSchema.safeParse(message).success).toBe(false);
  });
});
