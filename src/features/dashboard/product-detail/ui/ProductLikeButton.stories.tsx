import type { Meta, StoryObj } from "@storybook/nextjs";
import ProductLikeButton from "./ProductLikeButton";

const meta: Meta<typeof ProductLikeButton> = {
  title: "Features/Dashboard/ProductLikeButton",
  component: ProductLikeButton,
  tags: ["autodocs"],
  args: {
    isLiked: false,
    onToggle: () => {},
  },
};

export default meta;
type Story = StoryObj<typeof ProductLikeButton>;

/** 좋아요 전: 빈 하트. */
export const Default: Story = {};

/** 좋아요 후: 채운 하트. */
export const Liked: Story = {
  args: { isLiked: true },
};
