import AuthCallback from "../../../components/auth/AuthCallback";

type CallbackPageProps = {
  searchParams: Promise<{ next?: string }>;
};

export default async function GoogleAuthCallbackPage({ searchParams }: CallbackPageProps) {
  const params = await searchParams;
  const candidate = params.next || "/profile";
  const nextPath = candidate.startsWith("/") && !candidate.startsWith("//") ? candidate : "/profile";

  return <AuthCallback nextPath={nextPath} />;
}
