import Base
import ./Model.bend as Model

law cell_0:
  {Model.cell(9, 11, 28, 24, 12761, 0, False{}) == True{} : Bool}

law cell_1:
  {Model.cell(10, 11, 28, 24, 12761, 0, False{}) == True{} : Bool}

law step_1:
  {Model.adjacent(9, 11, 10, 11) == True{} : Bool}

law cell_2:
  {Model.cell(10, 12, 28, 24, 12769, 0, False{}) == True{} : Bool}

law step_2:
  {Model.adjacent(10, 11, 10, 12) == True{} : Bool}

law cell_3:
  {Model.cell(10, 13, 28, 24, 12289, 0, False{}) == True{} : Bool}

law step_3:
  {Model.adjacent(10, 12, 10, 13) == True{} : Bool}

law cell_4:
  {Model.cell(10, 14, 28, 24, 12289, 0, False{}) == True{} : Bool}

law step_4:
  {Model.adjacent(10, 13, 10, 14) == True{} : Bool}

law cell_5:
  {Model.cell(10, 15, 28, 24, 12289, 0, False{}) == True{} : Bool}

law step_5:
  {Model.adjacent(10, 14, 10, 15) == True{} : Bool}

law cell_6:
  {Model.cell(10, 16, 28, 24, 12289, 0, False{}) == True{} : Bool}

law step_6:
  {Model.adjacent(10, 15, 10, 16) == True{} : Bool}

law cell_7:
  {Model.cell(10, 17, 28, 24, 12289, 0, False{}) == True{} : Bool}

law step_7:
  {Model.adjacent(10, 16, 10, 17) == True{} : Bool}

law cell_8:
  {Model.cell(10, 18, 28, 24, 12289, 0, False{}) == True{} : Bool}

law step_8:
  {Model.adjacent(10, 17, 10, 18) == True{} : Bool}

law cell_9:
  {Model.cell(10, 19, 28, 24, 12289, 0, False{}) == True{} : Bool}

law step_9:
  {Model.adjacent(10, 18, 10, 19) == True{} : Bool}

law cell_10:
  {Model.cell(11, 19, 28, 24, 12289, 0, False{}) == True{} : Bool}

law step_10:
  {Model.adjacent(10, 19, 11, 19) == True{} : Bool}

law cell_11:
  {Model.cell(12, 19, 28, 24, 12289, 0, False{}) == True{} : Bool}

law step_11:
  {Model.adjacent(11, 19, 12, 19) == True{} : Bool}

law cell_12:
  {Model.cell(13, 19, 28, 24, 12801, 0, False{}) == True{} : Bool}

law step_12:
  {Model.adjacent(12, 19, 13, 19) == True{} : Bool}
