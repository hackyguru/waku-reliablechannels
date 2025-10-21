import dynamic from 'next/dynamic';
import Head from 'next/head';

// Import Chat component dynamically with SSR disabled
// This is necessary because Waku SDK uses browser-specific APIs
const Chat = dynamic(() => import('../components/Chat'), { ssr: false });

export default function Home() {
  return (
    <>
      <Head>
        <title>Waku Reliable Channel Chat</title>
        <meta name="description" content="Decentralized chat using Waku Protocol's reliable channels" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <Chat />
    </>
  );
}
