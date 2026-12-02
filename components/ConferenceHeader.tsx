'use client'

import { Calendar, MapPin, Users } from 'lucide-react'
import Image from 'next/image'

export default function ConferenceHeader() {
  return (
    <div className="w-full bg-white shadow-lg">
      {/* Top section with logos and organization names */}
      <div className="bg-gradient-to-r from-blue-900 via-blue-100 to-blue-900 text-white py-4">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-center gap-2">
           
            <div className="flex items-center">
              <Image
                src="/banner---1-delhi.jpg"
                alt="Apollo Hospital"
                width={500}
                height={400}
                className="rounded"
              />
            </div>

            <div className="flex items-center">
              <Image
                src="/apollo-logo.svg"
                alt="Apollo Hospital"
                width={300}
                height={100}
                className="rounded"
              />
            </div>
          </div>
        </div>
      </div>


      {/* Main conference announcement */}
      <div className="bg-gradient-to-r from-red-600 to-red-700 text-white py-8">
        <div className="max-w-6xl mx-auto px-4 text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-4 tracking-wide">
            Interventional Nephrology 2027
          </h1>
          <p className='text-2xl'>Sonocath Lab Workshop</p>
          <span className='text-2xl'>A Foundation Course for Nephrologists</span>
          <div className="flex flex-col md:flex-row justify-center items-center gap-6 text-lg">
            <div className="flex items-center gap-2">
              <MapPin className="w-5 h-5" />
              <span>Apollo Hospital, Sarita Vihar, New Delhi</span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              <span>Jan 2 - 3, 2027</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom section with training info */}
      <div className="bg-gray-900 text-white py-4">
        <div className="max-w-6xl mx-auto px-4 text-center">
          <div className="flex flex-col md:flex-row justify-center items-center gap-4">
            <Users className="w-6 h-6 text-yellow-400" />
            <span className="text-xl font-semibold">
              GET TRAINED BY LIVE SESSIONS
            </span>
            <span className="text-yellow-400 font-bold text-xl">
              INTERVENTION NEPHROLOGY CURRICULUM
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
