const firebaseProjectId = process.env.FIREBASE_PROJECT_ID;

if (!firebaseProjectId) {
  throw new Error(
    "Set FIREBASE_PROJECT_ID in the Convex deployment before deploying Firebase authentication."
  );
}

const authConfig = {
  providers: [
    {
      domain: `https://securetoken.google.com/${firebaseProjectId}`,
      applicationID: firebaseProjectId,
    },
  ],
};

export default authConfig;
