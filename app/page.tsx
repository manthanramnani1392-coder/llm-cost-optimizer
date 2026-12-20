import Calculator from "../components/Calculator";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl p-6 sm:p-10">
      <h1 className="text-4xl font-bold">LLM Cost Optimizer</h1>
      <p className="mt-2 text-lg">
        Find out how much you can save on your AI bill. Enter your workload and see the
        savings.
      </p>
      <Calculator />
    </main>
  );
}