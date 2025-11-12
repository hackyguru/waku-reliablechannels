import dynamic from 'next/dynamic';
import Head from 'next/head';

// Import AppContainer dynamically with SSR disabled
const AppContainer = dynamic(() => import('../components/AppContainer'), { 
  ssr: false,
  loading: () => (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      height: '100vh',
      fontSize: '18px',
      color: '#666'
    }}>
      Loading...
    </div>
  )
});

export default function Home() {
  return (
    <>
      <Head>
        <title>Local Hub - Connect Nearby</title>
        <meta name="description" content="Connect with people nearby - Chat, Map, and Marketplace" />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=0, viewport-fit=cover" />
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <AppContainer />
    </>
  );
}
