/**
 * @jest-environment jsdom
 */
import { fireEvent, render, screen } from '@testing-library/react';
import Login from '@/components/auth/Login';

const loginWithRedirect = jest.fn();
let authError: (Error & { error?: string; error_description?: string }) | undefined;
jest.mock('@auth0/auth0-react', () => ({
  useAuth0: () => ({ loginWithRedirect, error: authError }),
}));

const unverified = () =>
  Object.assign(new Error('Please verify your email address before logging in.'), {
    error: 'access_denied',
    error_description: 'Please verify your email address before logging in.',
  });

beforeEach(() => {
  loginWithRedirect.mockReset();
  authError = undefined;
  sessionStorage.clear();
});

describe('Login after the email link', () => {
  afterEach(() => window.history.replaceState({}, '', '/'));

  it('says the email is verified and signs the user in once, without a loop', () => {
    window.history.replaceState({}, '', '/?success=true&code=success&message=ok');
    render(<Login />);
    expect(screen.getByRole('status').textContent).toMatch(/email is verified/);
    expect(loginWithRedirect).toHaveBeenCalledTimes(1);
    expect(window.location.search).toBe('');
  });

  it('says the link may have expired when Auth0 reports failure', () => {
    window.history.replaceState({}, '', '/?success=false&code=invalid_link');
    render(<Login />);
    expect(screen.getByRole('status').textContent).toMatch(/may have expired/);
    expect(loginWithRedirect).not.toHaveBeenCalled();
  });

  it('shows nothing on a normal visit, and clears the address when dismissed', () => {
    render(<Login />);
    expect(screen.queryByRole('status')).toBeNull();

    window.history.replaceState({}, '', '/?success=false');
    render(<Login />);
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss message' }));
    expect(window.location.search).toBe('');
  });
});

describe('Login', () => {
  it('shows the sign-in button and no dialog on a normal visit', () => {
    render(<Login />);

    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));
    expect(loginWithRedirect).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('explains that the email must be verified when Auth0 sends the user back unverified', () => {
    authError = unverified();
    render(<Login />);

    expect(
      screen.getByRole('dialog', { name: 'Verify your email to continue' }),
    ).toBeTruthy();
  });

  it('lets the user sign in again once they have verified', () => {
    authError = unverified();
    render(<Login />);

    fireEvent.click(
      screen.getByRole('button', { name: /I've verified my email, sign in/ }),
    );
    expect(loginWithRedirect).toHaveBeenCalledTimes(1);
  });

  it('offers a new verification email, which signs in again so Auth0 can send one', () => {
    authError = unverified();
    render(<Login />);

    fireEvent.click(
      screen.getByRole('button', { name: 'Send me a new verification email' }),
    );
    expect(loginWithRedirect).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem('verifyEmailTried')).toBe('1');
  });

  it('remembers the attempt, so the next visit can say it is still unverified', () => {
    authError = unverified();
    render(<Login />);

    fireEvent.click(
      screen.getByRole('button', { name: /I've verified my email, sign in/ }),
    );
    expect(sessionStorage.getItem('verifyEmailTried')).toBe('1');
  });

  it('says the verification has not arrived when the user comes back unverified after trying', () => {
    sessionStorage.setItem('verifyEmailTried', '1');
    authError = unverified();
    render(<Login />);

    expect(screen.getByRole('alert').textContent).toMatch(
      /still haven't received your verification/,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Try signing in again' }));
    expect(loginWithRedirect).toHaveBeenCalledTimes(1);
  });

  it('shows no still-unverified message on the first visit', () => {
    authError = unverified();
    render(<Login />);

    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('forgets the attempt once the user is not in the unverified state any more', () => {
    sessionStorage.setItem('verifyEmailTried', '1');
    render(<Login />);

    expect(sessionStorage.getItem('verifyEmailTried')).toBeNull();
  });

  it('forgets the attempt when the dialog is closed', () => {
    sessionStorage.setItem('verifyEmailTried', '1');
    authError = unverified();
    render(<Login />);

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(sessionStorage.getItem('verifyEmailTried')).toBeNull();
  });

  it('still works when sessionStorage is unavailable', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    authError = unverified();
    render(<Login />);

    fireEvent.click(
      screen.getByRole('button', { name: /I've verified my email, sign in/ }),
    );
    expect(loginWithRedirect).toHaveBeenCalledTimes(1);
    jest.restoreAllMocks();
  });

  it('closes the dialog and clears the error from the address', () => {
    authError = unverified();
    window.history.replaceState({}, '', '/?error=access_denied&state=abc');
    render(<Login />);

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(window.location.search).toBe('');
  });

  it.each([
    ['a different access_denied reason', 'access_denied', 'Unauthorized'],
    ['another kind of error', 'login_required', 'Login required'],
  ])('does not show the dialog for %s', (_label, error, description) => {
    authError = Object.assign(new Error(description), {
      error,
      error_description: description,
    });
    render(<Login />);

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('does not show the dialog for an error without Auth0 details', () => {
    authError = new Error('Network down');
    render(<Login />);

    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

it('fills the visible screen height so the card stays centred', () => {
  const { container } = render(<Login />);
  expect(container.firstChild).toHaveClass('min-h-dvh');
});
