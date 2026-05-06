"use client";

import { GoogleOAuthProvider } from "@react-oauth/google";

export default function Providers({ children }) {
  // Thay thế YOUR_GOOGLE_CLIENT_ID bằng mã bạn vừa copy được
  const clientId = "874181685522-4g21tm9ojvo7rpkh64vvllvrpp36hcbs.apps.googleusercontent.com";

  return (
    <GoogleOAuthProvider clientId={clientId}>
      {children}
    </GoogleOAuthProvider>
  );
}
