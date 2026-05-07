const FaqPage = () => {
  const faqs = [
    {
      q: 'Why is my listing not visible?',
      a: 'All listings require admin approval before they appear publicly.'
    },
    {
      q: 'Can users post adoption listings?',
      a: 'Yes. Both users and vendors can post adopt listings.'
    },
    {
      q: 'How does live tracking work?',
      a: 'After a vendor approves your request, they share live location updates in real time.'
    },
    {
      q: 'How do I contact a lister?',
      a: 'Open any listing and click “Message Lister” to start a chat.'
    }
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">FAQ</h1>
      <div className="space-y-4">
        {faqs.map((item) => (
          <div key={item.q} className="rounded-3xl border border-black/5 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5">
            <p className="text-lg font-semibold">{item.q}</p>
            <p className="mt-2 text-sm text-black/60 dark:text-white/60">{item.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default FaqPage;
