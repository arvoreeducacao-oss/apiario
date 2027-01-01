import { type EventSubscription, requireOptionalNativeModule } from "expo";

type ToolCardsModule = {
  phone: () => Promise<{ token: string; key: string } | null>;
  end: (tool: string) => Promise<void>;
  leave: () => Promise<void>;
  addListener: (event: "onCardToken", listener: () => void) => EventSubscription;
};

export const toolCards = requireOptionalNativeModule<ToolCardsModule>("ToolCards");
