import { useDispatch, useSelector } from "react-redux";

function Homepage() {
  const user = useSelector((state) => state.auth.user);
  const dispatch = useDispatch();
  return (
    <div className="h-lvh w-full flex justify-center items-center flex-col gap-3">
      <h1 className="font-bold">Name: {user?.firstName}</h1>
      <h1>Email: {user?.emailId}</h1>
      <h1>ID: {user?._id}</h1>
    </div>
  );
}

export default Homepage;
