export interface AlertTransport {
  send(message: string): Promise<void>;
}

export class InMemoryAlertTransport implements AlertTransport {
  readonly messages: string[] = [];

  async send(message: string): Promise<void> {
    this.messages.push(message);
  }
}
