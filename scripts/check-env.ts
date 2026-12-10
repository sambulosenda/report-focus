import { envProblems } from "../src/lib/env-check";

// The deploy runs this in a throwaway container with the new image and the live settings, before the running site
// is touched (.github/workflows/deploy.yml). A failure stops the deploy and the site keeps serving.
const problems = envProblems(process.env);
if (problems.length) {
  console.error(`Missing or invalid settings:\n- ${problems.join("\n- ")}`);
  process.exit(1);
}
console.log("Settings OK.");
