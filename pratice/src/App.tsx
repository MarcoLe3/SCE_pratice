import { useRef, useState, useEffect, type SubmitEvent } from 'react'

interface RowData {
  symbol: string;
  price: number;
  high: number;
  low: number;
  open: number;
  fetchedAt: number;
}

function App() {
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const inputMinRef = useRef<HTMLInputElement>(null);
  const inputSecRef = useRef<HTMLInputElement>(null);
  const [symbol, setSymbol] = useState("");
  const [activeSymbol, setActiveSymbol] = useState("");
  const [rows, setRows] = useState<RowData[]>([]);
  const [now, setNow] = useState(Date.now())

  useEffect(()=>{
    const id = setInterval(()=> setNow(Date.now()), 1000);
    return () => clearInterval(id);
  },[])

  useEffect(()=> {
    if (!activeSymbol) return;
    let isCurrentSymbol = true

    const fetchData = async () => {
      try {
        const cleanSymbol = symbol.trim().toUpperCase();

        const apiKey = import.meta.env.VITE_FINNHUB_API_KEY
        if (!apiKey) throw new Error("api key not found");

        const URL = `https://finnhub.io/api/v1/quote?symbol=${cleanSymbol}&token=${apiKey}`;
        const res = await fetch(URL);
        if (!res.ok) throw new Error(`HTTP error ${res.status}`);
        const data = await res.json();
        if (!isCurrentSymbol) return;
        
        setRows((prevRows) => [...prevRows, 
          {
            symbol: cleanSymbol,
            price: data.c,
            high: data.h,
            low: data.l,
            open: data.o,
            fetchedAt: Date.now(),
        }]);
      } catch (err) {
        console.log(err);
        setError(err instanceof Error ? err.message: "Something went wrong");
      } finally {
        setIsLoading(false);
      }
    }

    fetchData();
    const id = setInterval(()=> fetchData(), 10000);

    return () => {
      isCurrentSymbol = false;
      clearInterval(id);
    }
  },[activeSymbol])

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setActiveSymbol(symbol.trim().toUpperCase());
  }
  const windowMs = (Number(inputMinRef.current?.value ?? 0) * 60 + Number(inputSecRef.current?.value ?? 0)) * 1000;
  const filterSymbol = symbol.trim().toUpperCase();

  const filterRows = rows.filter((row)=> {
    const matchTime = windowMs <= 0 || now - row.fetchedAt <= windowMs;
    const matchSymbol = !filterSymbol || filterSymbol === "$" || row.symbol.includes(filterSymbol);
    return matchTime && matchSymbol;
  })

  return (
    <div>
      <form onSubmit={handleSubmit}>
        <input 
          type="number"
          min = "0"
          ref = {inputMinRef}
          placeholder="MIN"
        />
        <input 
          type ="number"
          min = "0"
          ref = {inputSecRef}
          placeholder="SEC"
        />
        <input 
          type="text"
          value={symbol}
          onChange={(e)=> setSymbol(e.target.value)}
          placeholder="SYMBOL"
        />
        <button 
          type="submit" 
          disabled={isLoading}
          className="cursor-pointer"
        >
          Submit
        </button>
      </form>

      {isLoading && <p>Loading</p>}
      {error && <p role="alert">{error}</p>}
      {rows.length > 0 && 
        <table className="text-black">
          <thead>
            <tr className= "gap-4">
              <th>Symbol</th>
              <th>Price</th>
              <th>Open</th>
              <th>High</th>
              <th>Low</th>
              <th>Fetched</th>
            </tr>
          </thead>
          <tbody>
            {filterRows.map((row) => (
              <tr key = {row.fetchedAt} className="gap-4">
                <td>{row.symbol}</td>
                <td>{row.price}</td>
                <td>{row.open}</td>
                <td>{row.high}</td>
                <td>{row.low}</td>
                <td>{new Date(row.fetchedAt).toLocaleTimeString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    </div>
  )
}

export default App
