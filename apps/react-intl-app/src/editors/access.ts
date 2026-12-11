// Who may use the access page, which plays the IT department: give and
// withdraw the Editor role, disable accounts, end sessions, switch editing off.
//
// The demo has no administrators, so the page works only where the demo is
// meant to run: in development, or where DEMO_ACCESS_PAGE=1 says so. A real
// website does these things in its identity provider and its own
// administration, behind an administrator's sign-in, never on an open page.

export function accessPageAllowed(env: {NODE_ENV?: string; DEMO_ACCESS_PAGE?: string} = process.env) {
  return env.NODE_ENV === 'development' || env.DEMO_ACCESS_PAGE === '1';
}
