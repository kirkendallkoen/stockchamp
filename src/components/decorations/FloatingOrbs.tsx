const FloatingOrbs = () => {
  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
      {/* Large gradient orbs */}
      <div className="absolute -top-40 -right-40 w-96 h-96 bg-primary/20 rounded-full blur-3xl animate-float" />
      <div className="absolute top-1/3 -left-20 w-72 h-72 bg-accent/15 rounded-full blur-3xl animate-float-delayed" />
      <div className="absolute bottom-20 right-1/4 w-80 h-80 bg-pink/10 rounded-full blur-3xl animate-float-slow" />
      <div className="absolute -bottom-20 left-1/3 w-64 h-64 bg-cyan/15 rounded-full blur-3xl animate-float" />
      
      {/* Small sparkle dots */}
      <div className="absolute top-1/4 right-1/3 w-2 h-2 bg-yellow rounded-full animate-pulse" />
      <div className="absolute top-1/2 right-1/4 w-1.5 h-1.5 bg-primary rounded-full animate-pulse-delayed" />
      <div className="absolute bottom-1/3 left-1/4 w-2 h-2 bg-accent rounded-full animate-pulse" />
      <div className="absolute top-2/3 left-1/3 w-1 h-1 bg-pink rounded-full animate-pulse-delayed" />
    </div>
  );
};

export default FloatingOrbs;
