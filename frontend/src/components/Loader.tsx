// @ts-ignore: Vite resolves CSS imports at build time.
import './Loader.css'

const LoadingSpinner = () => {
  return (
    <div className="loader-container flex items-center justify-center ">
      <div  className="loader">

      </div>
    </div>
  )
}

export default LoadingSpinner