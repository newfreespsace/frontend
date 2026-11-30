import React from "react";

import { UserMeta } from "@/interfaces/UserMeta";
import { Link } from "@/utils/hooks";

interface UserLinkProps {
  children?: React.ReactNode;
  user: Pick<UserMeta, "username" | "nickname">;
}

const UserLink: React.FC<UserLinkProps> = props => {
  // TODO: rating color
  const escapedUsername = encodeURIComponent(props.user.username);
  // return <Link href={`/u/${escapedUsername}`}>{props.children || props.user.username}</Link>;
  return <Link href={`/u/${escapedUsername}`}>{props.children || props.user.nickname || props.user.username}</Link>;
};

export default UserLink;
