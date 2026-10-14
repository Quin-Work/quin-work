export const CLI_COMMAND_NAME = "quin";
export const CLI_PROCESS_NAME = "quin-cli";

interface ProcessTitleTarget {
  title: string;
}

export const setCliProcessTitle = (target: ProcessTitleTarget = process): void => {
  target.title = CLI_PROCESS_NAME;
};
