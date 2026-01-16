# dashboard.py
import asyncio
import websockets

async def listen():
    url = "ws://127.0.0.1:8000/ws"
    
    print(f"🔌 Connecting to {url}...")
    async with websockets.connect(url) as websocket:
        print("✅ Connected! Waiting for alerts... (Press Ctrl+C to stop)")
        
        while True:
            # Wait for message from server
            message = await websocket.recv()
            print(f"\n🔔 RECEIVED ALERT: {message}")

if __name__ == "__main__":
    try:
        asyncio.run(listen())
    except KeyboardInterrupt:
        print("\nDisconnected.")