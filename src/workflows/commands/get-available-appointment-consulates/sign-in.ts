import WorkflowCommand from '@/workflow-command';
import { GetAvailableAppointmentConsulatesExecutionState } from '@/workflows/execution-states';

export default class SignInWorkflowCommand extends WorkflowCommand<GetAvailableAppointmentConsulatesExecutionState> {
  static getId(): string {
    return 'sign-in';
  }

  public shouldRetry(): boolean {
    return true;
  }

  async retryableExecute(): Promise<void> {
    const { visaSystemLocation } = this.config.workflows.getAvailableAppointmentConsulates;
    // US Visa Info blocks default HeadlessChrome UA with 403. Spoof a normal Chrome UA.
    await this.page.setUserAgent(
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'
    );
    await this.page.goto(`https://ais.usvisa-info.com/${visaSystemLocation}/niv/users/sign_in`, {
      waitUntil: 'networkidle0',
    });

    let emailInputElement;
    try {
      emailInputElement = await this.page.waitForSelector('#user_email');
    } catch (e) {
      try {
        await this.page.screenshot({ path: '/tmp/visa-signin-fail.png', fullPage: true });
        const html = await this.page.content();
        require('fs').writeFileSync('/tmp/visa-signin-fail.html', html.slice(0, 50000));
        this.logger.debug('sign-in failed; saved snapshot', {
          url: this.page.url(),
          title: await this.page.title(),
        });
      } catch {}
      throw e;
    }
    const { visaCredentialsEmail, visaCredentialsPassword } = this.config.workflows.getAvailableAppointmentConsulates;

    await emailInputElement!.click();
    await this.page.keyboard.type(visaCredentialsEmail, { delay: 50 });

    const passwordInputElement = await this.page.waitForSelector('#user_password');

    await passwordInputElement!.click();
    await this.page.keyboard.type(visaCredentialsPassword, { delay: 50 });

    const policyAgreementInputElement = await this.page.waitForSelector('#policy_confirmed');
    await policyAgreementInputElement!.click();

    await this.page.keyboard.press('Enter');
  }
}
