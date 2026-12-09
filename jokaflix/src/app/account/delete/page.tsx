import AccountDeletionRequest from "../../../screens/AccountDeletionRequest";
import { createMetadata } from "../../../lib/seo";

export const metadata = createMetadata({ title: "Account deletion request", description: "Request deletion of your JokaFlix account and associated data.", path: "/account/delete", noIndex: true });

export default function Page() { return <AccountDeletionRequest />; }
