import { useContext } from "react";
import { AuthContext } from "./AuthContext";

function AppContent() {

  const { user, isLoading, error } =
    useContext(AuthContext);

  if (isLoading) {
    return <h3>Checking authentication...</h3>;
  }

  if (error) {
    return (
      <div className="text-center mt-5">
        <h2>Something went wrong!</h2>

        <p>{error}</p>

        <button
          onClick={() => window.location.reload()}
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <>
      {user ? (
        <h1>Welcome to Dashboard</h1>
      ) : (
        <h1>Please Login</h1>
      )}
    </>
  );
}

export default AppContent;