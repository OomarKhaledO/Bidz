import AccountView from "@/components/AccountView";

type MemberAccountPageProps = {
  params: { userId: string };
};

// /account/<id> is another member's account.
export default function MemberAccountPage({ params }: MemberAccountPageProps) {
  return <AccountView userId={params.userId} />;
}
