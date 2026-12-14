// Keep the Convex issuer and audience aligned with the Firebase project used
// by this app's client configuration.
const firebaseProjectId = "automessage-97e8b";

const authConfig = {
  providers: [
    {
      domain: `https://securetoken.google.com/${firebaseProjectId}`,
      applicationID: firebaseProjectId,
    },
  ],
};

export default authConfig;
