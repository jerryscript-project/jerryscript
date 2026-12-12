/* Copyright JS Foundation and other contributors, http://js.foundation
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

#include "jerryscript-port.h"
#include "jerryscript.h"

#include "test-common.h"

/**
 * Unit test's main function.
 */
int
main (void)
{
  TEST_INIT ();

  jerry_init (JERRY_INIT_EMPTY);

  /* A path without a separator is a basename on its own, so the offset is zero. */
  TEST_ASSERT (jerry_port_path_base ((const jerry_char_t *) "module.mjs") == 0);
  TEST_ASSERT (jerry_port_path_base ((const jerry_char_t *) "") == 0);

  TEST_ASSERT (jerry_port_path_base ((const jerry_char_t *) "/module.mjs") == 1);
  TEST_ASSERT (jerry_port_path_base ((const jerry_char_t *) "dir/module.mjs") == 4);
  TEST_ASSERT (jerry_port_path_base ((const jerry_char_t *) "dir/subdir/") == 11);

  jerry_cleanup ();

  return 0;
} /* main */
