import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
  }, [location.pathname]);

  return (
    <div className="site-container flex min-h-[65vh] items-center justify-center py-20">
      <div className="text-center">
        <p className="eyebrow">404</p>
        <h1 className="mt-4 font-display text-6xl">This page has moved.</h1>
        <p className="mx-auto mt-5 max-w-lg text-muted-foreground">Return to the Citrinemarbles collection and continue exploring objects in marble.</p>
        <Button asChild className="mt-8"><Link to="/shop">Explore the collection</Link></Button>
      </div>
    </div>
  );
};

export default NotFound;
