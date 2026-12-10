"use client";

import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { HomeIcon, CompassIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-black text-white font-sans">
      <Empty>
        <EmptyHeader>
          <EmptyTitle
            className="font-extrabold text-9xl leading-none select-none"
            style={{
              WebkitMaskImage: "linear-gradient(to bottom, rgba(0,0,0,1) 20%, rgba(0,0,0,0) 88%)",
              maskImage: "linear-gradient(to bottom, rgba(0,0,0,1) 20%, rgba(0,0,0,0) 88%)",
            }}
          >
            404
          </EmptyTitle>
          <EmptyDescription className="-mt-8 text-nowrap text-zinc-300">
            The page you&apos;re looking for might have been <br />
            moved or doesn&apos;t exist.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className={cn(buttonVariants({ variant: "default" }), "!no-underline")}
            >
              <HomeIcon className="size-4 mr-2" data-icon="inline-start" />
              Go Home
            </Link>

            <Link
              href="/register"
              className={cn(buttonVariants({ variant: "outline" }), "text-white !no-underline")}
            >
              <CompassIcon className="size-4 mr-2" data-icon="inline-start" />
              Register
            </Link>
          </div>
        </EmptyContent>
      </Empty>
    </div>
  );
}
