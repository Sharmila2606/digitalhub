export function AuthenticatorSetupGuide() {
  return (
    <section
      aria-labelledby="authenticator-guide-title"
      className="rounded-md border border-blue-200 bg-blue-50/70 p-4"
    >
      <h3
        id="authenticator-guide-title"
        className="text-sm font-semibold text-slate-900"
      >
        How to set up 2FA
      </h3>
      <ol className="mt-3 space-y-3 text-xs leading-5 text-slate-700">
        <li className="flex gap-3">
          <span className="font-semibold text-blue-700">1.</span>
          <div>
            <p>
              Install <strong>Google Authenticator</strong> or{" "}
              <strong>Microsoft Authenticator</strong> on your phone.
            </p>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
              <a
                href="https://play.google.com/store/apps/details?id=com.google.android.apps.authenticator2"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-blue-700 underline underline-offset-2"
              >
                Google Play Store
              </a>
              <a
                href="https://apps.apple.com/in/app/google-authenticator/id388497605"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-blue-700 underline underline-offset-2"
              >
                Apple App Store
              </a>
            </div>
          </div>
        </li>
        <li className="flex gap-3">
          <span className="font-semibold text-blue-700">2.</span>
          <p>
            Open the Authenticator app, tap <strong>+ (Scan a QR code)</strong>,
            and scan the code shown here. Do not use your normal phone camera.
          </p>
        </li>
        <li className="flex gap-3">
          <span className="font-semibold text-blue-700">3.</span>
          <p>
            Enter the <strong>6-digit code</strong> shown in the app to finish
            setup.
          </p>
        </li>
      </ol>
    </section>
  );
}